import "./index.css";
import { Routes, Route, BrowserRouter } from "react-router";
import { Board } from "./components/boards/board";

export function App() {
  return (
    <div className="app">
      <BrowserRouter>
        <Routes>
          <Route path="/board/:boardId" element={<Board />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;