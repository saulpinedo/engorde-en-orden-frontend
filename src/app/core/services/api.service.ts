import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  private buildUrl(path: string): string {
    const clean = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${clean}`;
  }

  private buildParams(query?: Record<string, string | number | boolean | undefined | null>): HttpParams | undefined {
    if (!query) return undefined;
    let params = new HttpParams();
    for (const [key, val] of Object.entries(query)) {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    }
    return params;
  }

  get<T>(path: string, query?: Record<string, string | number | boolean | undefined | null>): Promise<T> {
    return firstValueFrom(
      this.http.get<T>(this.buildUrl(path), { params: this.buildParams(query) })
    );
  }

  post<T>(path: string, body: unknown = {}): Promise<T> {
    return firstValueFrom(this.http.post<T>(this.buildUrl(path), body));
  }

  patch<T>(path: string, body: unknown = {}): Promise<T> {
    return firstValueFrom(this.http.patch<T>(this.buildUrl(path), body));
  }

  delete<T = void>(path: string, query?: Record<string, string | number | boolean | undefined | null>): Promise<T> {
    return firstValueFrom(
      this.http.delete<T>(this.buildUrl(path), { params: this.buildParams(query) })
    );
  }

  postForm<T>(path: string, formData: FormData): Promise<T> {
    return firstValueFrom(this.http.post<T>(this.buildUrl(path), formData));
  }
}
