import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { User, UserAccess } from '../models/types';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  listUsers(): Observable<{ success: boolean; data: User[] }> {
    return this.http.get<{ success: boolean; data: User[] }>(`${API_BASE_URL}/users`);
  }

  updateUserAccess(
    userId: number,
    access: UserAccess
  ): Observable<{ success: boolean; message: string; data: User }> {
    return this.http.patch<{ success: boolean; message: string; data: User }>(
      `${API_BASE_URL}/users/${userId}/access`,
      { access }
    );
  }
}
