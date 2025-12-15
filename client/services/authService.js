import api from "./api";

// Login function
export const login = async (loginIdentifier, password) => {
  const res = await api.post("/generate-token", {
    loginIdentifier,
    password,
  });
  localStorage.setItem("token", res.data.token);
  
  return res.data;
};

export const register = async (userData) => {
  // userData should match UserRegistrationRequest DTO on backend
  // e.g. { username, email, password, ... }
  const res = await api.post("/users/register", userData);
  return res.data;
};
// Get current logged-in user
export const getCurrentUser = async () => {
  const res = await api.get("/users/me");
  localStorage.setItem("user", JSON.stringify(res.data)); // assumes backend has /users/me endpoint
  return res.data;
};

// Logout
export const logout = () => {
  localStorage.removeItem("token");
};
