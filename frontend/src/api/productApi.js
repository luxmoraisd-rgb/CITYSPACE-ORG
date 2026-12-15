import axiosClient from "./axiosClient";


export const getProducts = () =>
  axiosClient.get(`/vendors/${VENDOR_ID}/events`);

export const createProduct = (formData) =>
  axiosClient.post("/vendor/register/events", formData);

export const updateProduct = (id, data) =>
  axiosClient.put(`/vendors/events/${id}`, data);

export const deleteProduct = (id) =>
  axiosClient.delete(`/vendors/events/${id}`);