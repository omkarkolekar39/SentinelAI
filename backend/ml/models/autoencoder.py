from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import torch
from sklearn.model_selection import train_test_split
from torch import nn
from torch.utils.data import DataLoader, TensorDataset


@dataclass(frozen=True)
class AutoencoderTrainingConfig:
    hidden_dim: int
    learning_rate: float
    batch_size: int
    epochs: int
    patience: int
    gradient_clip: float
    seed: int


class Autoencoder(nn.Module):
    def __init__(self, input_dim: int, hidden_dim: int) -> None:
        super().__init__()
        bottleneck = max(4, hidden_dim // 2)
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, bottleneck),
            nn.ReLU(),
        )
        self.decoder = nn.Sequential(
            nn.Linear(bottleneck, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, input_dim),
        )

    def forward(self, features: torch.Tensor) -> torch.Tensor:
        latent = self.encoder(features)
        return self.decoder(latent)


def seed_autoencoder(seed: int) -> None:
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
    torch.use_deterministic_algorithms(True, warn_only=True)


def build_autoencoder(input_dim: int, hidden_dim: int, device: torch.device) -> Autoencoder:
    return Autoencoder(input_dim=input_dim, hidden_dim=hidden_dim).to(device)


def fit_autoencoder(
    train_data: np.ndarray,
    *,
    input_dim: int,
    config: AutoencoderTrainingConfig,
    device: torch.device,
) -> tuple[Autoencoder, float]:
    seed_autoencoder(config.seed)
    train_split, val_split = train_test_split(train_data, test_size=0.2, random_state=config.seed)
    model = build_autoencoder(input_dim=input_dim, hidden_dim=config.hidden_dim, device=device)
    optimizer = torch.optim.Adam(model.parameters(), lr=config.learning_rate)
    criterion = nn.MSELoss()
    loader = DataLoader(
        TensorDataset(torch.tensor(train_split, dtype=torch.float32)),
        batch_size=min(config.batch_size, len(train_split)),
        shuffle=True,
    )
    validation_tensor = torch.tensor(val_split, dtype=torch.float32, device=device)
    best_state = None
    best_loss = float("inf")
    patience_left = config.patience

    for _ in range(config.epochs):
        model.train()
        for (batch,) in loader:
            batch = batch.to(device)
            optimizer.zero_grad(set_to_none=True)
            reconstructed = model(batch)
            loss = criterion(reconstructed, batch)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), config.gradient_clip)
            optimizer.step()

        model.eval()
        with torch.no_grad():
            validation_reconstructed = model(validation_tensor)
            validation_loss = float(criterion(validation_reconstructed, validation_tensor).item())

        if validation_loss < best_loss:
            best_loss = validation_loss
            best_state = {key: value.detach().cpu() for key, value in model.state_dict().items()}
            patience_left = config.patience
        else:
            patience_left -= 1
            if patience_left <= 0:
                break

    if best_state:
        model.load_state_dict(best_state)
    return model, best_loss


def reconstruct_rows(model: Autoencoder, features: np.ndarray, device: torch.device) -> np.ndarray:
    with torch.no_grad():
        tensor = torch.tensor(features, dtype=torch.float32, device=device)
        return model(tensor).cpu().numpy()
