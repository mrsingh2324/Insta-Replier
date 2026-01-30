import React from 'react'
import { Route, Routes } from 'react-router'
import Home from '../Home/Home.jsx'
import Login from '../AuthComponent/Login.jsx'
import Register from '../AuthComponent/Register.jsx'
import About from '../About/About.jsx'
import Contact from '../Contact/Contact.jsx'
import Products from '../Products/Products.jsx'

const RoutesComponent = () => {
  return (
    <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/login' element={<Login />} />
        <Route path='/register' element={<Register />} />
        <Route path='/about' element={<About />} />
        <Route path='/contact' element={<Contact />} />
        <Route path='/products' element={<Products />} />
        <Route path='*' element={<div>404 Not Found</div>} />
    </Routes>
  )
}

export default RoutesComponent
