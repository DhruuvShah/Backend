import { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { LoaderCircle } from "lucide-react";
import { AuthContext } from "./context/auth";
import Login from "./components/Login";
import Home from "./components/Home";

export default function App() {
  const { user } = useContext(AuthContext);
  return (
    <>
      <Toaster />
      {user === undefined ? (
        <div className="start">
          <LoaderCircle aria-label="Checking session" className="spin" />
        </div>
      ) : (
        <Routes>
          <Route
            path="/login"
            element={user ? <Navigate replace to="/" /> : <Login key="login" />}
          />
          <Route
            path="/register"
            element={
              user ? (
                <Navigate replace to="/" />
              ) : (
                <Login key="register" register />
              )
            }
          />
          <Route
            path="/"
            element={user ? <Home /> : <Navigate replace to="/login" />}
          />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      )}
    </>
  );
}
