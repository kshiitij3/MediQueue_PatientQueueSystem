// src/components/VitalsChart.jsx
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";

export default function VitalsChart({ data }) {
  if (!data || data.length === 0) {
    return <p className="text-[#6E6485]">No vitals data yet.</p>;
  }

  const chartData = data.map((item) => ({
    ...item,
    temperatureLabel: item.temperature != null ? `${item.temperature} deg F` : "--"
  }));

  return (
    <div className="rounded-[1.5rem] bg-[#F2EAE0]/70 p-4 shadow-inner">
      <h2 className="mb-4 font-semibold text-[#44385F]">Vitals Graph</h2>

      <div className="overflow-x-auto">
        <LineChart width={560} height={300} data={chartData}>
          <CartesianGrid stroke="#B4D3D9" strokeDasharray="3 3" />
          <XAxis dataKey="time" stroke="#6E6485" />
          <YAxis stroke="#6E6485" />
          <Tooltip
            formatter={(value, name) => {
              if (name === "temperature") {
                return [`${value} deg F`, "Temperature"];
              }

              if (name === "heartRate") {
                return [`${value} bpm`, "Heart Rate"];
              }

              return [value, name];
            }}
            contentStyle={{
              backgroundColor: "#F2EAE0",
              border: "1px solid #BDA6CE",
              borderRadius: "16px",
              color: "#44385F"
            }}
          />
          <Legend />
          <Line type="monotone" dataKey="temperature" name="Temperature (deg F)" stroke="#9B8EC7" strokeWidth={3} />
          <Line type="monotone" dataKey="heartRate" name="Heart Rate (bpm)" stroke="#B4D3D9" strokeWidth={3} />
        </LineChart>
      </div>
    </div>
  );
}
