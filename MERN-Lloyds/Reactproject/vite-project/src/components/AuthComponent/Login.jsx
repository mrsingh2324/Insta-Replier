import React from "react";
import { useState } from "react";
import "./Login.css";
import { Link } from "react-router";
import Cookies from 'js-cookie'
import { useNavigate } from "react-router";
import Error from "../Errors/Error";
const Login = () => {
    const [userEmail, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("")

    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        const userDetails = {
            "email": userEmail,
            "password": password
            }

        console.log(userDetails);

        const url = 'http://localhost:3000/api/auth/login';
        const options = {
            method: "POST",
            body: JSON.stringify(userDetails),
            headers: {
                "Content-Type": "application/json"
            }
        }
        const response =  await fetch(url, options);
        if(!response.ok) {
            setError("Invalid Credentials");
            return;
            
        }
        const data = await response.json();
        const token = data.token;
        Cookies.set('token', token , {expires: 7});

        const savedToken = Cookies.get('token');
        console.log(savedToken);

        navigate('/');

    }

    const handleUserEmailChange = (e) => {
        e.preventDefault();
        setEmail(e.target.value);
    }
    const handlePasswordChange = (e) => {
        e.preventDefault();
        setPassword(e.target.value);
    }
  return (
    <div className="login-page">
      <div className="login-page-left-image">
        <img
          src="https://static.vecteezy.com/system/resources/thumbnails/003/689/228/small/online-registration-or-sign-up-login-for-account-on-smartphone-app-user-interface-with-secure-password-mobile-application-for-ui-web-banner-access-cartoon-people-illustration-vector.jpg"
          alt="Login"
        />
      </div>

      <form action="submit" className="login-page-right-side">
        <h1>Login</h1>
        <label htmlFor="email" className="login-label">
          Email:
        </label>
        <input type="email" id="email" name="email" onChange={handleUserEmailChange} required />
        <label htmlFor="password">Password:</label>
        <input type="text" id="password" name="password" onChange={handlePasswordChange} required />
        <button type="submit" className="login-button" onClick={handleLogin}>
          Login
        </button>
        <p className="login-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
        {error && <Error error={error}/>}
      </form>
    </div>
  );
};

export default Login;
