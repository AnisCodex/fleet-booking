const COLORS = {
  REQUESTED: 'bg-yellow-100 text-yellow-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  DRIVER_ARRIVING: 'bg-indigo-100 text-indigo-800',
  STARTED: 'bg-purple-100 text-purple-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-200 text-gray-700',
};

export default function StatusBadge({ status }) {
  const classes = COLORS[status] || 'bg-gray-100 text-gray-700';
  return (
    <span className={`inline-block px-2 py-1 rounded text-xs font-bold tracking-wide ${classes}`}>
      {status.replace('_', ' ')}
    </span>
  );
}
