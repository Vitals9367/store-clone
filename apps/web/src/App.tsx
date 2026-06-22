import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HomePage } from "@web/pages/HomePage";
import { JobPage } from "@web/pages/JobPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/jobs/:id" element={<JobPage />} />
      </Routes>
    </BrowserRouter>
  );
}
