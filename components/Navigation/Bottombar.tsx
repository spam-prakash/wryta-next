import Link from "next/link"
import { bottomNavigationLinks } from "./navigationLinks"
import { Bell, CirclePlus, House, Search, Settings, User } from "lucide-react"

const Bottombar = () => {
    
    return (
        <div className="md:hidden absolute bottom-0 h-10 bg-surface w-full px-4 py-6 flex flex-row justify-between items-center border-t border-border">
            {bottomNavigationLinks.map(({name,link,icon:Icon}) => {
                return(
                    <Link
                    key={name}
                    href={link}>
                        <Icon size={22}/>
                    </Link>
                )
            })}
        </div>
    )
}

export default Bottombar