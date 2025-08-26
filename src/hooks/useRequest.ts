import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import { useMemo } from "react";

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

const createAxiosInstance = (getToken: () => string | null): AxiosInstance => {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";
  const instance = axios.create({ baseURL, timeout: 15000 });

  instance.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error) => {
      if (error.response && error.response.data && error.response.data.error) {
        return Promise.reject(new Error(error.response.data.error));
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

export const useRequest = (getToken: () => string | null) => {
  const client = useMemo(() => createAxiosInstance(getToken), [getToken]);

  const get = async <T = unknown>(url: string, config?: AxiosRequestConfig) => {
    const res = await client.get<ApiResponse<T>>(url, config);
    return res.data;
  };

  const post = async <T = unknown, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig) => {
    const res = await client.post<ApiResponse<T>>(url, body, config);
    return res.data;
  };

  const put = async <T = unknown, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig) => {
    const res = await client.put<ApiResponse<T>>(url, body, config);
    return res.data;
  };

  const del = async <T = unknown>(url: string, config?: AxiosRequestConfig) => {
    const res = await client.delete<ApiResponse<T>>(url, config);
    return res.data;
  };

  return { get, post, put, del };
};


