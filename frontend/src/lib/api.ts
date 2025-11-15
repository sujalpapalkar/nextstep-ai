import axios, { AxiosInstance } from 'axios';
import { AuthResponse, LoginRequest, SignupRequest, Analysis, ChatMessage, ChatRequest } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use((config) => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && typeof window !== 'undefined') {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  async signup(data: SignupRequest): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/auth/signup', data);
    return response.data;
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/auth/login', data);
    return response.data;
  }

  async submitGithub(githubUrl: string): Promise<Analysis> {
    const response = await this.client.post<Analysis>('/profile/github', { githubUrl });
    return response.data;
  }

  async submitLinkedIn(linkedinUrl: string): Promise<Analysis> {
    const response = await this.client.post<Analysis>('/profile/linkedin', { linkedinUrl });
    return response.data;
  }

  async submitResume(file: File): Promise<Analysis> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post<Analysis>('/profile/resume', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async getAnalyses(): Promise<Analysis[]> {
    const response = await this.client.get<Analysis[]>('/analysis');
    return response.data;
  }

  async getAnalysisById(id: number): Promise<Analysis> {
    const response = await this.client.get<Analysis>(`/analysis/${id}`);
    return response.data;
  }

  async sendChatMessage(data: ChatRequest): Promise<ChatMessage> {
    const response = await this.client.post<ChatMessage>('/chat', data);
    return response.data;
  }

  async getChatHistory(): Promise<ChatMessage[]> {
    const response = await this.client.get<ChatMessage[]>('/chat/history');
    return response.data;
  }
}

export const api = new ApiClient();