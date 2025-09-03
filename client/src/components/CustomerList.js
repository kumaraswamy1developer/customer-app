import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listCustomers, deleteCustomer, customersWithMultipleAddresses } from '../api';
import ConfirmModal from './ConfirmModal';

export default function CustomerList(){
  const [rows,setRows]=useState([]);
  const [meta,setMeta]=useState({page:1,limit:10,total:0,totalPages:1,sortBy:'created_at',sortOrder:'DESC'});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [sp,setSp]=useSearchParams();
  const [showConfirm,setShowConfirm]=useState(false);
  const [toDelete,setToDelete]=useState(null);
  const [multiList,setMultiList]=useState([]);

  const q = {
    page: Number(sp.get('page')||1), limit:Number(sp.get('limit')||10),
    sortBy: sp.get('sortBy')||'created_at', sortOrder: sp.get('sortOrder')||'DESC',
    search: sp.get('search')||'', city: sp.get('city')||'', state: sp.get('state')||'', pincode: sp.get('pincode')||'',
    onlyOneAddress: sp.get('onlyOneAddress')||''
  };

  function updateQuery(next){
    const merged={...q,...next}; const params=new URLSearchParams();
    Object.entries(merged).forEach(([k,v])=>{ if(v!==''&&v!==null&&typeof v!=='undefined') params.set(k,v); });
    setSp(params);
  }

  async function fetchData(){
    setLoading(true); setError('');
    try{
      const res = await listCustomers(q);
      setRows(res.data); setMeta(res.pagination);
      const m = await customersWithMultipleAddresses(2); setMultiList(m.data||[]);
    }catch(e){ setError(e?.response?.data?.error?.message || e.message); }
    finally{ setLoading(false); }
  }

  useEffect(()=>{ fetchData(); /* eslint-disable-next-line */ }, [sp.toString()]);

  function onSort(col){ const order = q.sortBy===col && q.sortOrder==='ASC' ? 'DESC':'ASC'; updateQuery({sortBy:col, sortOrder:order}); }
  function clearFilters(){ updateQuery({search:'',city:'',state:'',pincode:'',onlyOneAddress:'',page:1}); }

  return (
    <div className="panel">
      <h2 style={{marginTop:0}}>Customers</h2>
      {message && <div className="alert good">{message}</div>}
      {error && <div className="alert bad">{error}</div>}

      <div className="controls">
        <input placeholder="Search" value={q.search} onChange={e=>updateQuery({search:e.target.value,page:1})}/>
        <input placeholder="City" value={q.city} onChange={e=>updateQuery({city:e.target.value,page:1})}/>
        <input placeholder="State" value={q.state} onChange={e=>updateQuery({state:e.target.value,page:1})}/>
        <input placeholder="Pincode" value={q.pincode} onChange={e=>updateQuery({pincode:e.target.value,page:1})}/>
        <label className="checkbox">
          <input type="checkbox" checked={q.onlyOneAddress==='1'} onChange={e=>updateQuery({onlyOneAddress:e.target.checked?'1':'',page:1})}/>
          Only One Address
        </label>
        <button onClick={clearFilters}>Clear</button>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th><button onClick={()=>onSort('first_name')}>Name</button></th>
              <th><button onClick={()=>onSort('phone')}>Phone</button></th>
              <th>Email</th>
              <th>Account</th>
              <th>Addr Count</th>
              <th>Only One</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7">Loading...</td></tr>
            ) : rows.length===0 ? (
              <tr><td colSpan="7">No records</td></tr>
            ) : (
              rows.map(row => (
                <tr key={row.id}>
                  <td>{row.first_name} {row.last_name}</td>
                  <td>{row.phone}</td>
                  <td>{row.email || '-'}</td>
                  <td>{row.account_type}</td>
                  <td>{row.address_count}</td>
                  <td>{row.only_one_address ? 'Yes' : (row.address_count===1 ? 'Yes':'No')}</td>
                  <td className="row-actions">
                    <Link className="btn-small" to={`/customers/${row.id}`}>View</Link>
                    <Link className="btn-small" to={`/customers/${row.id}/edit`}>Edit</Link>
                    <button className="btn-small btn-danger" onClick={()=>{setToDelete(row); setShowConfirm(true);}}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button disabled={meta.page<=1} onClick={()=>updateQuery({page:meta.page-1})}>Prev</button>
        <span className="muted">Page {meta.page}/{meta.totalPages}</span>
        <button disabled={meta.page>=meta.totalPages} onClick={()=>updateQuery({page:meta.page+1})}>Next</button>
        <select value={meta.limit} onChange={e=>updateQuery({limit:Number(e.target.value),page:1})}>
          <option value="5">5</option>
          <option value="10">10</option>
          <option value="25">25</option>
        </select>
      </div>

      <h3 style={{marginTop:'1rem'}}>Customers with Multiple Addresses</h3>
      <ul>
        {multiList.map(m => (
          <li key={m.customer_id}>
            <Link to={`/customers/${m.customer_id}`}>#{m.customer_id} {m.first_name} {m.last_name}</Link> — {m.address_count} addresses
          </li>
        ))}
      </ul>

      <ConfirmModal
        open={showConfirm}
        title="Delete Customer?"
        description={toDelete?`This will remove ${toDelete.first_name} ${toDelete.last_name}.`:''}
        onCancel={()=>setShowConfirm(false)}
        onConfirm={async()=>{
          await deleteCustomer(toDelete.id);
          setShowConfirm(false);
          setToDelete(null);
          setMessage('Deleted');
          fetchData();
        }}
      />
    </div>
  );
}
