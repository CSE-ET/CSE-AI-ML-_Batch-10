import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";

function Charts({ students }) {
  // Data for Bar Chart (Academic Success)
  const academicData = [
    { name: "Excellent", value: students.filter(s => s.prediction === "Excellent").length },
    { name: "Good", value: students.filter(s => s.prediction === "Good").length },
    { name: "Average", value: students.filter(s => s.prediction === "Average").length },
    { name: "Poor", value: students.filter(s => s.prediction === "Poor").length },
  ];

  // Data for Pie Chart (Placement)
  const placementData = [
    { name: "High", value: students.filter(s => s.placementPrediction === "High").length },
    { name: "Low", value: students.filter(s => s.placementPrediction === "Low").length },
  ];

  const COLORS = ["#0088FE", "#FF8042", "#00C49F", "#FFBB28"];

  return (
    <div style={{ display: "flex", gap: "40px", marginTop: "30px" }}>
      
      {/* Academic Bar Chart */}
      <BarChart width={400} height={300} data={academicData}>
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="value" fill="#0088FE" />
      </BarChart>

      {/* Placement Pie Chart */}
      <PieChart width={400} height={300}>
        <Pie
          data={placementData}
          cx={200}
          cy={150}
          outerRadius={100}
          fill="#8884d8"
          dataKey="value"
          label
        >
          {placementData.map((entry, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>

    </div>
  );
}

export default Charts;
