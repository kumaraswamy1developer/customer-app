import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getCustomer, listAddresses, createAddress, updateAddress, markOnlyOneAddress } from '../api';
import AddressList from '../components/AddressList';
import AddressForm from '../components/AddressForm';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingAddr, setEditingAddr] = useState(null);

  async function fetchAll() {
    setError(''); setMessage('');
    try {
      const res = await getCustomer(id);
      setCustomer(res.data.customer);
      const ar = await listAddresses(id);
      setAddresses(ar.data);
    } catch (e) { setError(e?.response?.data?.error?.message || e.message); }
  }

  useEffect(()=>{ fetchAll(); /* eslint-disable-next-line */ }, [id]);

  async function addAddress(form) {
    try {
      await createAddress(id, form);
      setMessage('Address added');
      setEditingAddr(null);
      fetchAll();
    } catch (e) { setError(e?.response?.data?.error?.message || e.message); }
  }

  async function saveAddress(form) {
    try {
      await updateAddress(editingAddr.id, form);
      setMessage('Address updated');
      setEditingAddr(null);
      fetchAll();
    } catch (e) { setError(e?.response?.data?.error?.message || e.message); }
  }

  async function ensureOnlyOneFlag() {
    try {
      const res = await markOnlyOneAddress(id);
      setMessage(res.message || 'Flag updated');
      fetchAll();
    } catch (e) { setError(e?.response?.data?.error?.message || e.message); }
  }

  if (!customer) return <div className="panel">Loading...</div>;

  return (
    <div className="grid-2">
      <div className="panel">
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'.5rem'}}>
          <h2 style={{margin:0}}>Customer #{customer.id}</h2>
          <div className="row-actions">
            <Link className="btn-small btn-primary" to={`/customers/${id}/edit`}>Edit</Link>
            <button className="btn-small" onClick={()=>navigate(-1)}>Back</button>
          </div>
        </div>

        {message && <div className="alert good">{message}</div>}
        {error && <div className="alert bad">{error}</div>}

        <div className="table-wrap" style={{marginTop:'.5rem'}}>
          <table className="detail-table">
            <tbody>
              <tr><th>Full Name</th><td>{customer.first_name} {customer.last_name}</td></tr>
              <tr><th>Phone</th><td>{customer.phone}</td></tr>
              <tr><th>Email</th><td>{customer.email || '-'}</td></tr>
              <tr><th>Account Type</th><td>{customer.account_type}</td></tr>
              <tr><th>Only One Address</th><td>{customer.only_one_address ? 'Yes' : 'No'}</td></tr>
              <tr><th>Created At</th><td>{new Date(customer.created_at).toLocaleString()}</td></tr>
              <tr><th>Updated At</th><td>{new Date(customer.updated_at).toLocaleString()}</td></tr>
            </tbody>
          </table>
        </div>

        <div style={{marginTop:'.75rem'}}>
          <button className="btn-small btn-warn" onClick={ensureOnlyOneFlag}>Recheck "Only One Address"</button>
        </div>
      </div>

      <div>
        <div className="panel">
          <h3 style={{marginTop:0}}>Addresses</h3>
          <div className="table-wrap">
            <AddressList items={addresses} onEdit={setEditingAddr} onChanged={fetchAll} />
          </div>
        </div>
        <div className="panel" style={{marginTop:'.75rem'}}>
          <h3 style={{marginTop:0}}>{editingAddr ? 'Edit Address' : 'Add Address'}</h3>
          <AddressForm
            value={editingAddr || undefined}
            onSubmit={editingAddr ? saveAddress : addAddress}
            submitText={editingAddr ? 'Update' : 'Add'}
          />
        </div>
      </div>
    </div>
  );
}
