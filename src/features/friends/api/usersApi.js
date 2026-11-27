import { api } from "@shared";

export const usersApi = {
  list: (params) => api.get("/users", { params }),
  search: (q) => api.get("/users/search", { params: { q } }),
  admins: () => api.get("/users/admins"),
  get: (id) => api.get(`/users/${id}`),
  create: (data) => api.post("/users", data),
  update: (id, data) => api.patch(`/users/${id}`, data),
  toggle: (id) => api.patch(`/users/${id}/toggle-active`),
  remove: (id) => api.delete(`/users/${id}`),
};
