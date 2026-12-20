import { useState, useEffect } from "react";
import api from "../api/axios";
import { AuthContext } from "./auth";
import toast from "react-hot-toast";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    const controller = new AbortController();
    const interceptor = api.interceptors.response.use(null, (error) => {
      if (
        error.response?.status === 401 &&
        error.config.url.startsWith("/posts")
      ) {
        setUser(null);
        toast.error("Please sign in again.");
      }
      return Promise.reject(error);
    });
    api
      .get("/auth/me", { signal: controller.signal, timeout: 6000 })
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      });
    return () => {
      controller.abort();
      api.interceptors.response.eject(interceptor);
    };
  }, []);
  async function authenticate(path, credentials) {
    const { data } = await api.post("/auth/" + path, credentials);
    setUser(data.user);
  }
  async function logout() {
    try {
      await api.post("/auth/logout");
      setUser(null);
    } catch {
      toast.error("Could not sign out. Try again.");
    }
  }
  return (
    <AuthContext.Provider value={{ user, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
