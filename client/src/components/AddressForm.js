
import React, { useEffect, useState } from 'react';
const initial = { line1:'', line2:'', city:'', state:'', pincode:'', country:'India', type:'shipping', is_active:true };
export default function AddressForm({ value = initial, onSubmit, submitText="Save" }){
  const [form,setForm]=useState(value); const [errors,setErrors]=useState({});
  useEffect(()=>{ setForm(value||initial); },[value]);
  function validate(f){ const e={}; if(!f.line1||f.line1.trim().length<3)e.line1='Address line is required'; if(!f.city||f.city.trim().length<2)e.city='City is required'; if(!f.state||f.state.trim().length<2)e.state='State is required'; if(!/^[1-9][0-9]{5}$/.test(f.pincode||''))e.pincode='Pincode must be 6 digits'; return e; }
  async function handleSubmit(e){ e.preventDefault(); const em=validate(form); setErrors(em); if(Object.keys(em).length===0){ await onSubmit(form);}}
  return (<form className="form" onSubmit={handleSubmit} noValidate>
    <fieldset>
      <div><label>Address Line 1</label><input value={form.line1} onChange={e=>setForm({...form, line1:e.target.value})}/>{errors.line1 && <small className="alert bad">{errors.line1}</small>}</div>
      <div><label>Address Line 2</label><input value={form.line2||''} onChange={e=>setForm({...form, line2:e.target.value})}/></div>
      <div><label>City</label><input value={form.city} onChange={e=>setForm({...form, city:e.target.value})}/>{errors.city && <small className="alert bad">{errors.city}</small>}</div>
      <div><label>State</label><input value={form.state} onChange={e=>setForm({...form, state:e.target.value})}/>{errors.state && <small className="alert bad">{errors.state}</small>}</div>
      <div><label>Pincode</label><input value={form.pincode} onChange={e=>setForm({...form, pincode:e.target.value})}/>{errors.pincode && <small className="alert bad">{errors.pincode}</small>}</div>
      <div><label>Country</label><input value={form.country||''} onChange={e=>setForm({...form, country:e.target.value})}/></div>
      <div><label>Type</label><select value={form.type} onChange={e=>setForm({...form, type:e.target.value})}><option value="shipping">Shipping</option><option value="billing">Billing</option><option value="other">Other</option></select></div>
      <div><label>Active</label><select value={form.is_active?'1':'0'} onChange={e=>setForm({...form, is_active:e.target.value==='1'})}><option value="1">Yes</option><option value="0">No</option></select></div>
    </fieldset>
    <div className="actions"><button type="submit" className="btn">{submitText}</button></div>
  </form>);
}
