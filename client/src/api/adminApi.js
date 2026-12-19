import api from './axios';

export const adminApi = {
  async listUsers() {
    const { data } = await api.get('/admin/users');
    return data.data;
  },
  async updateUserRole(userId, role) {
    const { data } = await api.patch(`/admin/users/${userId}/role`, { role });
    return data.data;
  },
};
