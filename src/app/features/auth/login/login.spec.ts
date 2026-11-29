import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_BASE_URL } from '../../../core/config/api.config';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    router.navigate = async () => true;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create and reject invalid form submission', () => {
    expect(component).toBeTruthy();
    component.form.setValue({ email: 'bad-email', password: '123' });
    component.submit();
    httpMock.expectNone(`${API_BASE_URL}/auth/login`);
    expect(component.form.invalid).toBe(true);
  });

  it('submits valid credentials once even on rapid double click', () => {
    component.form.setValue({ email: 'user@logistics.com', password: 'User@123' });
    component.submit();
    component.submit();

    const reqs = httpMock.match(`${API_BASE_URL}/auth/login`);
    expect(reqs.length).toBe(1);
    reqs[0].flush({
      success: true,
      message: 'Login successful',
      token: 'jwt-abc',
      user: {
        id: 2,
        email: 'user@logistics.com',
        role: 'USER',
        access: 'CREATE',
        created_at: new Date().toISOString(),
      },
    });

    expect(component.loading()).toBe(false);
  });
});
