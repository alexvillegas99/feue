import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TOKEN_KEY } from '../../common/const/const';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, CommonModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  loginForm!: FormGroup;
  isSubmitting = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      cedula: [
        '',
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(10),
          Validators.pattern(/^\d+$/),
        ],
      ],
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;

    const { email, cedula } = this.loginForm.value;

    this.authService.login(email, cedula).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        console.log('Login OK', res);
        // Token + user ya se guardaron en AuthService (localStorage)
        this.router.navigate(['/home']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        console.error('Error login', err.error.message.message);
        this.errorMessage =
          err.error.message.message ||
          'Datos inválidos, por favor verifica tu correo y cédula.';
      },
    });
  }

  get emailControl() {
    return this.loginForm.get('email');
  }

  get cedulaControl() {
    return this.loginForm.get('cedula');
  }
}
