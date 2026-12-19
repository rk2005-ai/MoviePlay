import api from './axios';

export const userApi = {
  async getWatchlist() {
    const { data } = await api.get('/user/watchlist');
    return data.data;
  },
  async addToWatchlist(mediaId) {
    const { data } = await api.post(`/user/watchlist/${mediaId}`);
    return data.data;
  },
  async removeFromWatchlist(mediaId) {
    const { data } = await api.delete(`/user/watchlist/${mediaId}`);
    return data.data;
  },
  async getHistory() {
    const { data } = await api.get('/user/history');
    return data.data;
  },
  async saveProgress(payload) {
    const { data } = await api.post('/user/history', payload);
    return data.data;
  },
  async removeHistory(mediaId) {
    const { data } = await api.delete(`/user/history/${mediaId}`);
    return data.data;
  },
  async getLists() {
    const { data } = await api.get('/user/lists');
    return data.data;
  },
  async createList(payload) {
    const { data } = await api.post('/user/lists', payload);
    return data.data;
  },
  async toggleListItem(listId, mediaId) {
    const { data } = await api.patch(`/user/lists/${listId}/toggle/${mediaId}`);
    return data.data;
  },
  async deleteList(listId) {
    const { data } = await api.delete(`/user/lists/${listId}`);
    return data.data;
  },
  async getSharedList(slug) {
    const { data } = await api.get(`/lists/shared/${slug}`);
    return data.data;
  },
};
