import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { PuffLoader } from 'react-spinners';
import api from '../services/axios';

function GoogleRegistrationRedirect() {
  const navigate = useNavigate();
  const hasRunRef = useRef(false);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const handleRedirect = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const verificationToken = urlParams.get('verification_token');
      const errorMessage = urlParams.get('message');

      if (errorMessage) {
        localStorage.setItem('registration_error_message', errorMessage);
        navigate('/signup', { replace: true });
        return;
      }

      if (!verificationToken) {
        console.error('Missing verification_token in callback URL:', window.location.href);
        localStorage.setItem(
          'registration_error_message',
          'Missing verification token from Google login.'
        );
        navigate('/signup', { replace: true });
        return;
      }

      try {
        const response = await api.get(
          `/authentication/get_authorization_tokens/${encodeURIComponent(verificationToken)}`,
          { withCredentials: true }
        );

        const data = response?.data;
        if (response.status === 200 && data && typeof data === 'object') {
          if (data.store_date != null) {
            localStorage.setItem('store_date', String(data.store_date));
          }
          if (data.store_time != null) {
            localStorage.setItem('store_time', String(data.store_time));
          }

          localStorage.removeItem('registration_error_message');

          // Hard navigation ensures root auth state re-initializes with the new cookie.
          // Replace with refreshAuth() + navigate('/', { replace: true }) if your AuthContext provides one.
          window.location.replace('/');
          return;
        }

        console.error('Unexpected response payload:', response);
        localStorage.setItem(
          'registration_error_message',
          'Unexpected response while completing Google login.'
        );
        navigate('/signup', { replace: true });
      } catch (error) {
        console.error('Error during token retrieval:', {
          message: error?.message,
          code: error?.code,
          status: error?.response?.status,
          data: error?.response?.data,
        });

        const detailedError =
          error?.response?.data?.message ||
          error?.response?.data?.detail ||
          error?.message ||
          'An error occurred during the registration process.';

        localStorage.setItem('registration_error_message', detailedError);
        navigate('/signup', { replace: true });
      }
    };

    handleRedirect();
  }, [navigate]);

  return (
    <section className="w-full h-screen flex flex-col items-center justify-center bg-[#050A12]">
      <PuffLoader color="white" size={100} />
      <h1 className="text-xl mt-6 text-white" style={{ fontFamily: 'Poppins' }}>
        Just A Moment
      </h1>
    </section>
  );
}

export default GoogleRegistrationRedirect;