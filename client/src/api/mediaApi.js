import api from './axios';

export const mediaApi = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/media', { params: cleanParams });
    return data.data;
  },
  async getFeatured() {
    const { data } = await api.get('/media/featured');
    return data.data;
  },
  async getTrending() {
    const { data } = await api.get('/media/trending');
    return data.data;
  },
  async getLatest() {
    const { data } = await api.get('/media/latest');
    return data.data;
  },
  async getLive() {
    const { data } = await api.get('/media/live');
    return data.data;
  },
  async getById(id) {
    const { data } = await api.get(`/media/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/media', payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/media/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await api.delete(`/media/${id}`);
    return data.data;
  },
  async getAdminStats() {
    const { data } = await api.get('/media/admin/stats');
    return data.data;
  },
  async uploadImage(file, kind = 'poster') {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('kind', kind);
    const { data } = await api.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
  async getReviews(mediaId) {
    const { data } = await api.get(`/media/${mediaId}/reviews`);
    return data.data;
  },
  async upsertReview(mediaId, payload) {
    const { data } = await api.post(`/media/${mediaId}/reviews`, payload);
    return data.data;
  },
  async deleteReview(mediaId, reviewId) {
    const { data } = await api.delete(`/media/${mediaId}/reviews/${reviewId}`);
    return data.data;
  },
  async tmdbSearch(q, type = 'movie') {
    const { data } = await api.get('/media/admin/tmdb-search', { params: { q, type } });
    return data.data;
  },
  async getLiveChat(mediaId) {
    const { data } = await api.get(`/media/${mediaId}/live-chat`);
    return data.data;
  },
  async postLiveChat(mediaId, message) {
    const { data } = await api.post(`/media/${mediaId}/live-chat`, { message });
    return data.data;
  },
};
