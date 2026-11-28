// src/utils/validation.js
import * as yup from 'yup';

export const loginSchema = yup.object().shape({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = yup.object().shape({
  name: yup.string().required('Name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password'), null], 'Passwords must match')
    .required('Please confirm your password'),
});

export const uploadSchema = yup.object().shape({
  patientId: yup.string().required('Patient ID is required'),
  files: yup.array().min(1, 'At least one file is required'),
});

export const chatSchema = yup.object().shape({
  message: yup.string().required('Message is required').min(1, 'Message cannot be empty'),
});
