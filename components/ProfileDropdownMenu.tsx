'use client'
import profileImg from '@/public/profile.jpeg'
import Image from 'next/image'
import { useState } from 'react'

const ProfileMenu = ({user}:any) => {
    const [open, setOpen] = useState(false)

    return (
        <div className="relative">
            <button onClick={()=>setOpen(!open)}>
                <Image 
                src={profileImg} 
                width={32} height={32} 
                alt='profile image' 
                className='w-10 h-10 rounded-full object-fill'/>
            </button>
            {open &&(
                <div className="absolute right-0 mt-2 w-30 bg-primary-foreground shadow-lg rounded-lg p-3 flex flex-col items-start">

                    <button>Profile</button>

                    <button>Logout</button>

                </div>
            )}
        </div>
    )
}

export default ProfileMenu