'use client'

import { Sun, Moon } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

const ThemeToggle = () => {
    const {resolvedTheme, setTheme} = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(()=>{
        setMounted(true)
    },[])

    if(!mounted){
        return(
            <button
            className="p-2"
            disabled
            aria-label="Change Theme"
            >
                <Sun size={22}/>
            </button>
        )
    }

    const isDark = resolvedTheme === 'dark'

    return(
        <button
        onClick={()=> setTheme(isDark ? 'light' : 'dark')}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        className="p-2 rounded-full hover:bg-surface-secondary transition"
        >
            {isDark ?(
                <Sun size={22}/>
            ):(
               <Moon size={22}/> 
            )
            }
        </button>
    )
}

export default ThemeToggle