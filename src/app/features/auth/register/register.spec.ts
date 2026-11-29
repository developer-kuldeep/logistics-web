import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_BASE_URL } from '../../../core/config/api.config';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    router.navigate = async () => true;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('validates minimum password length before submitting', () => {
    expect(component).toBeTruthy();
    component.form.setValue({
      email: 'newuser@logistics.com',
      password: '123',
      role: 'USER',
      access: 'CREATE',
    });
    component.submit();
    httpMock.expectNone(`${API_BASE_URL}/auth/register`);
    expect(component.form.controls.password.invalid).toBe(true);
  });

  it('registers USER with selected access and avoids duplicate submit', () => {
    component.form.setValue({
      email: 'newuser@logistics.com',
      password: 'Password@1',
      role: 'USER',
      access: 'VIEW',
    });
    component.submit();
    component.submit();

    const reqs = httpMock.match(`${API_BASE_URL}/auth/register`);
    expect(reqs.length).toBe(1);
    expect(reqs[0].request.body).toEqual({
      email: 'newuser@logistics.com',
      password: 'Password@1',
      role: 'USER',
      access: 'VIEW',
    });
    reqs[0].flush({
      success: true,
      message: 'Registered',
      token: 'jwt-new',
      user: {
        id: 5,
        email: 'newuser@logistics.com',
        role: 'USER',
        access: 'VIEW',
        created_at: new Date().toISOString(),
      },
    });
    expect(component.loading()).toBe(false);
  });
});
