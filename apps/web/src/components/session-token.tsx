'use client';

import { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { getAccessToken } from '@/lib/api';

export function SessionToken() {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => setValue(getAccessToken()), []);

  function saveToken() {
    window.localStorage.setItem('dinedash_access_token', value.trim());
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="token-control">
      <label htmlFor="access-token"><KeyRound size={14} /> Shared Auth access token</label>
      <div className="token-entry"><input id="access-token" type="password" autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Paste your team-issued JWT" /><button className="small-button" type="button" onClick={saveToken}>{saved ? 'Saved' : 'Connect'}</button></div>
    </div>
  );
}