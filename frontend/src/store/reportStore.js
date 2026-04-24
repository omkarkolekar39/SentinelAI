const SELECTED_CUSTOMER_KEY = 'sentinelai.selected-customer';

export function getSelectedCustomerAccount() {
  return localStorage.getItem(SELECTED_CUSTOMER_KEY) || '';
}

export function setSelectedCustomerAccount(accountId) {
  if (!accountId) {
    localStorage.removeItem(SELECTED_CUSTOMER_KEY);
    return;
  }
  localStorage.setItem(SELECTED_CUSTOMER_KEY, accountId);
}
