import apiClient from './apiClient';

export const loginRequest = (email, password) =>
  apiClient.post('/auth/login', { email, password }).then((res) => res.data.data);

export const createRide = (payload) =>
  apiClient.post('/rides', payload).then((res) => res.data.data);

export const listRides = (params = {}) =>
  apiClient.get('/rides', { params }).then((res) => res.data.data);

export const getRide = (id) =>
  apiClient.get(`/rides/${id}`).then((res) => res.data.data);

export const acceptRide = (id) =>
  apiClient.post(`/rides/${id}/accept`).then((res) => res.data.data);

export const updateRideStatus = (id, status) =>
  apiClient.patch(`/rides/${id}/status`, { status }).then((res) => res.data.data);

export const cancelRide = (id) =>
  apiClient.post(`/rides/${id}/cancel`).then((res) => res.data.data);

export const getMetrics = () =>
  apiClient.get('/admin/metrics').then((res) => res.data.data);
