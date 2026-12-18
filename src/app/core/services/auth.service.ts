import { Injectable, signal, computed, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from './api.service';
import { AUTH_TOKEN_KEY } from '../interceptors/auth.interceptor';

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  role: string;
}

/** Sesión simplificada: lo mínimo que la app necesita. */
export interface AppSession {
  user: AuthUser;
  accessToken: string;
}

interface AuthApiResponse {
  accessToken: string;
  user: AuthUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  /** Emite cuando el estado de auth cambia (login/logout). */
  public authChange = new Subject<void>();

  private userSignal = signal<AuthUser | null>(null);
  private sessionSignal = signal<AppSession | null>(null);
  private initialisedSignal = signal<boolean>(false);

  user = this.userSignal.asReadonly();
  session = this.sessionSignal.asReadonly();
  isAuthenticated = computed(() => !!this.userSignal());
  initialised = this.initialisedSignal.asReadonly();

  private initPromise: Promise<void> | null = null;

  /**
   * Resuelve cuando termina la verificación inicial del JWT guardado.
   * Usar en provideAppInitializer para que el authGuard no se ejecute antes.
   */
  waitForAuth(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.restoreSession();
    }
    return this.initPromise;
  }

  private async restoreSession(): Promise<void> {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      this.initialisedSignal.set(true);
      return;
    }

    try {
      const user = await this.api.get<AuthUser>('/auth/me');
      this.userSignal.set(user);
      this.sessionSignal.set({ user, accessToken: token });
    } catch {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      this.userSignal.set(null);
      this.sessionSignal.set(null);
    } finally {
      this.initialisedSignal.set(true);
      this.authChange.next();
    }
  }

  async signIn(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await this.api.post<AuthApiResponse>('/auth/login', { email, password });
      this.setSession(res);
      return { success: true };
    } catch (error) {
      return { success: false, error: this.friendlyError(error) };
    }
  }

  async signUp(email: string, password: string, name?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await this.api.post<AuthApiResponse>('/auth/register', { email, password, name });
      this.setSession(res);
      return { success: true };
    } catch (error) {
      return { success: false, error: this.friendlyError(error) };
    }
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    this.userSignal.set(null);
    this.sessionSignal.set(null);
    this.authChange.next();
    await this.router.navigate(['/auth/login']);
  }

  private setSession(res: AuthApiResponse): void {
    localStorage.setItem(AUTH_TOKEN_KEY, res.accessToken);
    this.userSignal.set(res.user);
    this.sessionSignal.set({ user: res.user, accessToken: res.accessToken });
    this.initialisedSignal.set(true);
    this.authChange.next();
  }

  private friendlyError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const msg = error.error?.message;
      if (Array.isArray(msg)) return msg[0];
      if (typeof msg === 'string' && msg.length > 0) return msg;
      if (error.status === 0) return 'No se pudo conectar con el servidor.';
    }
    return 'Error desconocido';
  }
}
