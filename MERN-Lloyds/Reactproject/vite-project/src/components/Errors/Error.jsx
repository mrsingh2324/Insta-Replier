import React from 'react'

const Error = (props) => {
    console.log({props})
    console.log(props.error)
  return (
    <div>
        {props.error}
    </div>
  )
}

export default Error
