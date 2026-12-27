import logo from '@/public/icon.png'
import profileImg from '@/public/profile.jpeg'
import Image from 'next/image'
import ThemeToggle from '../ThemeToggle'
import MobileSidebar from './Sidebar/MobileSidebar'
const Navbar = () => {
    return(
        <nav className='sticky top-0 z-50 flex items-center justify-between bg-background p-3 border-b border-border md:border-0'>
            <div className='right flex gap-2 items-center'>
                <MobileSidebar/>
                <Image src={logo} width={22} alt='Logo'/>
                <h1 className='text-xl font-bold md:text-3xl'>Wryta</h1>
            </div>
            <div className="center hidden md:block">
                <input 
                type='text'
                placeholder='search notes, creators or moods..'
                className='bg-surface-secondary px-10 py-2 border border-border w-[40vw] rounded-4xl'
                />
            </div>
            <div className='flex gap-5 pr-6'>
                <ThemeToggle/>
                <Image 
                src={profileImg} 
                width={32} height={32} 
                alt='profile image' 
                className='w-10 h-10 rounded-full object-fill'/>
            </div>
        </nav>
    )
}

export default Navbar