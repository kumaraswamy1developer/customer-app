import React from 'react';
import { deleteAddress } from '../api';

export default function AddressList({ items = [], onEdit, onChanged }) {
  async function remove(id) {
    if (window.confirm('Delete this address?')) {
      await deleteAddress(id);
      onChanged && onChanged();
    }
  }

  if (items.length === 0) {
    return <p className="muted" style={{padding:'.5rem .25rem'}}>No addresses</p>;
  }

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Line 1</th>
          <th>Line 2</th>
          <th>City</th>
          <th>State</th>
          <th>Pincode</th>
          <th>Type</th>
          <th>Active</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {items.map(a => (
          <tr key={a.id}>
            <td>{a.line1}</td>
            <td>{a.line2 || '-'}</td>
            <td>{a.city}</td>
            <td>{a.state}</td>
            <td>{a.pincode}</td>
            <td>{a.type}</td>
            <td>{a.is_active ? 'Yes' : 'No'}</td>
            <td className="row-actions">
              <button className="btn-small" onClick={()=>onEdit && onEdit(a)}>Edit</button>
              <button className="btn-small btn-danger" onClick={()=>remove(a.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
