
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createCustomer, getCustomer, updateCustomer } from '../api';
import CustomerForm from '../components/CustomerForm';

export default function CustomerFormPage({ mode='create' }){
  const { id } = useParams();
  const navigate = useNavigate();
  const [initial,setInitial]=useState(null);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');

  useEffect(()=>{ async function load(){
    if(mode==='edit'){ try{ const res = await getCustomer(id); setInitial(res.data.customer); }catch(e){ setError(e?.response?.data?.error?.message || e.message);} }
    else setInitial({});
  } load(); },[id,mode]);

  async function handleCreate(form){ try{ await createCustomer(form); setMessage('Customer created'); navigate('/customers'); }catch(e){ setError(e?.response?.data?.error?.message || e.message);} }
  async function handleUpdate(form){ try{ await updateCustomer(id, form); setMessage('Customer updated'); navigate(`/customers/${id}`); }catch(e){ setError(e?.response?.data?.error?.message || e.message);} }

  if(!initial) return <div className="panel">Loading...</div>;

  return (<div className="panel">
    <h2 style={{marginTop:0}}>{mode==='edit' ? 'Edit Customer' : 'New Customer'}</h2>
    {message && <div className="alert good">{message}</div>}
    {error && <div className="alert bad">{error}</div>}
    <CustomerForm value={initial} onSubmit={mode==='edit' ? handleUpdate : handleCreate} submitText={mode==='edit' ? 'Update' : 'Create'} />
  </div>);
}
