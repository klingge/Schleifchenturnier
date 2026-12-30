import { Navigate, Route, Routes } from "react-router-dom";
import { AdminArea } from "@/features/access/AdminArea";

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminArea />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
