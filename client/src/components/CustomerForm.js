
import React, { useEffect, useState } from 'react';
const initial = { first_name:'', last_name:'', phone:'', email:'', account_type:'regular' };
export default function CustomerForm({ value = initial, onSubmit, submitText="Save" }){
  const [form,setForm]=useState(value); const [errors,setErrors]=useState({});
  useEffect(()=>{ setForm(value||initial); },[value]);
  function validate(f){ const e={}; if(!f.first_name||f.first_name.trim().length<2)e.first_name='First name is required (min 2)'; if(!f.last_name||f.last_name.trim().length<2)e.last_name='Last name is required (min 2)'; if(!/^[0-9]{10}$/.test(f.phone||''))e.phone='Phone must be 10 digits'; if(f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email='Invalid email'; return e; }
  async function handleSubmit(e){ e.preventDefault(); const em=validate(form); setErrors(em); if(Object.keys(em).length===0){ await onSubmit(form);}}
  return (<form className="form" onSubmit={handleSubmit} noValidate>
    <fieldset>
      <div><label>First Name</label><input value={form.first_name} onChange={e=>setForm({...form, first_name:e.target.value})}/>{errors.first_name && <small className="alert bad">{errors.first_name}</small>}</div>
      <div><label>Last Name</label><input value={form.last_name} onChange={e=>setForm({...form, last_name:e.target.value})}/>{errors.last_name && <small className="alert bad">{errors.last_name}</small>}</div>
      <div><label>Phone</label><input value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})}/>{errors.phone && <small className="alert bad">{errors.phone}</small>}</div>
      <div><label>Email</label><input value={form.email||''} onChange={e=>setForm({...form, email:e.target.value})}/>{errors.email && <small className="alert bad">{errors.email}</small>}</div>
      <div><label>Account Type</label><select value={form.account_type||'regular'} onChange={e=>setForm({...form, account_type:e.target.value})}><option value="regular">Regular</option><option value="premium">Premium</option><option value="business">Business</option></select></div>
    </fieldset>
    <div className="actions"><button type="submit" className="btn"> {submitText} </button></div>
  </form>);
}
