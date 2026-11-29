import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../core/config/api.config';
import { AdminUsers } from './admin-users';

describe('AdminUsers', () => {
  let component: AdminUsers;
  let fixture: ComponentFixture<AdminUsers>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminUsers],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminUsers);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads users and toggles USER access between CREATE and VIEW', () => {
    fixture.detectChanges();
    const listReq = httpMock.expectOne(`${API_BASE_URL}/users`);
    const sampleUser = {
      id: 2,
      email: 'user@logistics.com',
      role: 'USER' as const,
      access: 'CREATE' as const,
      created_at: new Date().toISOString(),
    };
    listReq.flush({ success: true, data: [sampleUser] });
    fixture.detectChanges();

    expect(component.users().length).toBe(1);

    component.toggleAccess(sampleUser);
    const patchReq = httpMock.expectOne(`${API_BASE_URL}/users/2/access`);
    expect(patchReq.request.body).toEqual({ access: 'VIEW' });
    patchReq.flush({
      success: true,
      message: 'Updated',
      data: { ...sampleUser, access: 'VIEW' },
    });

    expect(component.users()[0].access).toBe('VIEW');
  });
});
