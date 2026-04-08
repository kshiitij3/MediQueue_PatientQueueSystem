// components/QueueList.jsx
export default function QueueList({ queue, onSelect, selectedPatientId }) {
  if (!queue.length) {
    return <p className="text-sm text-[#6E6485]">No patients in queue yet.</p>;
  }

  return (
    <div className="space-y-3">
      {queue.map((patient) => (
        <button
          key={patient._id}
          type="button"
          onClick={() => onSelect?.(patient)}
          className={`w-full rounded-[1.5rem] border px-4 py-4 text-left shadow-sm transition ${
            selectedPatientId === patient._id
              ? "border-[#9B8EC7] bg-[#BDA6CE]/25"
              : "border-[#B4D3D9]/55 bg-white/70 hover:border-[#9B8EC7]/60 hover:bg-[#B4D3D9]/20"
          }`}
        >
          <div className="font-semibold text-[#44385F]">
            #{patient.queueNo} - {patient.name}
          </div>
          <div className="mt-1 text-sm text-[#6E6485]">
            Status: {patient.status} | Step: {patient.step}
          </div>
        </button>
      ))}
    </div>
  );
}
