import api from './axios';

export const collectionApi = {
  async listPublic() {
    const { data } = await api.get('/collections');
    return data.data;
  },
  async listAdmin() {
    const { data } = await api.get('/collections/admin');
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/collections', payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/collections/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await api.delete(`/collections/${id}`);
    return data.data;
  },
};
