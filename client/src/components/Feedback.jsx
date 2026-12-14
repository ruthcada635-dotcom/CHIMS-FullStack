import React from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react';
export function LoadingState() {
  return <div className="state-message"><LoaderCircle className="spin" size={22} /> Loading residents...</div>;
}
export function ErrorState({
  message,
  onRetry
}) {
  return <div className="state-message error-state"><AlertCircle size={22} /><span>{message}</span>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div>;
}
export function SuccessMessage({
  children
}) {
  if (!children) return null;
  return <div className="toast success-toast" role="status"><CheckCircle2 size={18} />{children}</div>;
}
