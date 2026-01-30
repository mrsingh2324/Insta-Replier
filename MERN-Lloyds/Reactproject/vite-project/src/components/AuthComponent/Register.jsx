import React from 'react'
import { Link } from 'react-router'
import { useState } from 'react'
import Error from '../Errors/error'

const Register = () => {
    const [username, setUsername] = useState("");
    const [userEmail, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("")

    const setUsernameHandler = (e) => {
        setUsername(e.target.value);
    };

    const setUserEmailHandler = (e) => {
        setEmail(e.target.value);
    };
    
    const setPasswordHandler = (e) => {
        setPassword(e.target.value);
    };
    const setConfirmPasswordHandler = (e) => {
        setConfirmPassword(e.target.value);
    }
    const handleRegister = async (e) => {
        e.preventDefault();
        if(password !== confirmPassword) {
            alert("Passwords do not match");
            return;
        }
        const userDetails = {
            "username": username,
            "email": userEmail,
            "password": password
            }
            
        console.log(userDetails);

        const url = 'http://localhost:3000/api/auth/register';
        const options = {
            method: "POST",
            body: JSON.stringify(userDetails),
            headers: {
                "Content-Type": "application/json"
            }
        }
        const response =  await fetch(url, options);
        if(!response.ok) {
            setError(response.statusText);
        }
        console.log(response);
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
        <h1>Register</h1>
        <label htmlFor="username" className="login-label">
          Username:
        </label>
        <input type="text" id="username" name="username" onChange={setUsernameHandler} required />
        <label htmlFor="email" className="login-label">
          Email:
        </label>

        <input type="email" id="email" name="email" onChange={setUserEmailHandler} required />
        <label htmlFor="password">Password:</label>
        <input type="text" id="password" name="password" onChange={setPasswordHandler} required />
        <label htmlFor="confirmPassword">Confirm Password:</label>
        <input type="text" id="confirmPassword" name="confirmPassword" onChange={setConfirmPasswordHandler} required />

        <button type="submit" className="login-button" onClick={handleRegister}>
          Register
        </button>
        <p className="login-link">
          Already have an account? <Link to="/login">Login</Link>
        </p>
        {error && <Error error={error}/>}

      </form>
    </div>
  )
}

export default Register
