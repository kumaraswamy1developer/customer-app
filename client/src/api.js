import axios from 'axios';

// Use CRA proxy (set in package.json) so baseURL is '/api'
const api = axios.create({ baseURL: '/api', timeout: 15000 });

const json = (res) => {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

const qs = (obj = {}) =>
  Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

export const listCustomers = (params={}) =>
  api.get('/customers', { params }).then(r => r.data);

export const createCustomer = (p) =>
  api.post('/customers', p).then(r => r.data);

export const getCustomer = (id) =>
  api.get(`/customers/${id}`).then(r => r.data);

export const updateCustomer = (id, p) =>
  api.put(`/customers/${id}`, p).then(r => r.data);

// Simple signature; no force flag needed anymore
export const deleteCustomer = (id) =>
  api.delete(`/customers/${id}`).then(r => r.data);

export const listAddresses = (cid, params={}) =>
  api.get(`/customers/${cid}/addresses`, { params }).then(r => r.data);

export const createAddress = (cid, p) =>
  api.post(`/customers/${cid}/addresses`, p).then(r => r.data);

export const updateAddress = (aid, p) =>
  api.put(`/addresses/${aid}`, p).then(r => r.data);

export const deleteAddress = (aid) =>
  api.delete(`/addresses/${aid}`).then(r => r.data);

// 1) customersWithMultipleAddresses -> GET /api/addresses/multiple?min=2
export async function customersWithMultipleAddresses(min = 2) {
  return fetch(`/api/addresses/multiple?min=${encodeURIComponent(min)}`).then(json);
}

// 2) markOnlyOneAddress -> POST /api/customers/:id/mark-only-one-address
export async function markOnlyOneAddress(customerId) {
  return fetch(`/api/customers/${customerId}/mark-only-one-address`, {
    method: "POST",
  }).then(json);
}
