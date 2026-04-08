// components/Alerts.jsx
export default function Alerts({ alerts }) {
  if (!alerts.length) {
    return <p className="text-sm text-[#6E6485]">No alerts right now.</p>;
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert, index) => (
        <div
          key={`${alert.patientId || "alert"}-${index}`}
          className="rounded-[1.5rem] border border-[#BDA6CE]/55 bg-[#F2EAE0]/80 p-4 text-sm"
        >
          <div className="font-semibold text-[#44385F]">{alert.patientName || "Patient alert"}</div>
          <div className="mt-1 text-[#6D3E63]">
            {alert.type === "heartRate" ? "High heart rate" : "High temperature"}: {alert.value}
          </div>
        </div>
      ))}
    </div>
  );
}
