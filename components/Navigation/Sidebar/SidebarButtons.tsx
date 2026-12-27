import Link from "next/link"
import type { NavigationItem } from "./navigationLinks"

const SidebarButtons = ({ items }: { items: NavigationItem }) => {
    const {name,link,icon:Icon} = items
    
    return(
        <Link 
            href={link}
            className="text-lg flex gap-2 items-center rounded-2xl hover:bg-surface-elevated transition-all duration-300 py-2 px-4 w-[80%] "
            >
            <Icon size={22}/>
            {name}
        </Link>
    )
}

export default SidebarButtons