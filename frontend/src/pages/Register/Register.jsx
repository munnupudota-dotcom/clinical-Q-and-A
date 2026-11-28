import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { FaEnvelope, FaLock, FaUser, FaStethoscope, FaEye, FaEyeSlash, FaUserMd } from 'react-icons/fa';
import { useAuth } from '../../hooks/useAuth';
import styles from './Register.module.css';

const schema = yup.object().shape({
  full_name: yup.string().required('Full name is required'),
  username: yup.string().required('Username is required').min(3, 'At least 3 characters'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required('Password is required').min(6, 'At least 6 characters'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password'), null], 'Passwords must match')
    .required('Please confirm your password'),
  role: yup.string().oneOf(['doctor', 'patient', 'admin']).required(),
});

const Register = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { role: 'doctor' },
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    setError('');
    try {
      // Send EXACTLY what backend expects
      await registerUser({
        email: data.email,
        username: data.username,
        password: data.password,
        full_name: data.full_name,
        role: data.role,
      });
      navigate('/login');
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
          ? detail.map((d) => d.msg).join(', ')
          : err.message || 'Registration failed';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.registerPage}>
      <div className={styles.registerContainer}>
        <div className={styles.registerCard}>
          <div className={styles.brand}>
            <div className={styles.logo}><FaStethoscope /></div>
            <h1>ClinicalQA</h1>
            <p>Create your account</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Full Name
                <div className={styles.inputWrapper}>
                  <FaUser className={styles.inputIcon} />
                  <input
                    type="text"
                    {...register('full_name')}
                    className={`${styles.input} ${errors.full_name ? styles.error : ''}`}
                    placeholder="Dr. Sarah Johnson"
                    disabled={isLoading}
                  />
                </div>
                {errors.full_name && <span className={styles.errorText}>{errors.full_name.message}</span>}
              </label>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Username
                <div className={styles.inputWrapper}>
                  <FaUser className={styles.inputIcon} />
                  <input
                    type="text"
                    {...register('username')}
                    className={`${styles.input} ${errors.username ? styles.error : ''}`}
                    placeholder="doctor1"
                    disabled={isLoading}
                  />
                </div>
                {errors.username && <span className={styles.errorText}>{errors.username.message}</span>}
              </label>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Email Address
                <div className={styles.inputWrapper}>
                  <FaEnvelope className={styles.inputIcon} />
                  <input
                    type="email"
                    {...register('email')}
                    className={`${styles.input} ${errors.email ? styles.error : ''}`}
                    placeholder="doctor@example.com"
                    disabled={isLoading}
                  />
                </div>
                {errors.email && <span className={styles.errorText}>{errors.email.message}</span>}
              </label>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Role
                <div className={styles.inputWrapper}>
                  <FaUserMd className={styles.inputIcon} />
                  <select
                    {...register('role')}
                    className={styles.input}
                    disabled={isLoading}
                  >
                    <option value="doctor">Doctor</option>
                    <option value="patient">Patient</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </label>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Password
                <div className={styles.inputWrapper}>
                  <FaLock className={styles.inputIcon} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    className={`${styles.input} ${errors.password ? styles.error : ''}`}
                    placeholder="At least 6 characters"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    className={styles.passwordToggle}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {errors.password && <span className={styles.errorText}>{errors.password.message}</span>}
              </label>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                Confirm Password
                <div className={styles.inputWrapper}>
                  <FaLock className={styles.inputIcon} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('confirmPassword')}
                    className={`${styles.input} ${errors.confirmPassword ? styles.error : ''}`}
                    placeholder="Confirm password"
                    disabled={isLoading}
                  />
                </div>
                {errors.confirmPassword && <span className={styles.errorText}>{errors.confirmPassword.message}</span>}
              </label>
            </div>

            {error && <div className={styles.errorMessage}>{error}</div>}

            <button type="submit" className={styles.registerButton} disabled={isLoading}>
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className={styles.loginText}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
