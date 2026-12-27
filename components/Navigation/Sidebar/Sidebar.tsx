import Image from "next/image"
import logo from '@/public/icon.png'
import SidebarButtons from "./SidebarButtons"
import { sidebarNvigationLinks, sidebarFooterLinks } from "../navigationLinks"

const Sidebar = () => {
    return (
        <div className="fixed left-0 top-0 z-100 hidden h-screen w-[20vw] flex-col justify-between border-r-3 border-border/50 bg-background p-4 md:flex">
            <div className="first flex flex-col gap-10">
                <div className='right flex p-3 gap-2 items-center'>
                <Image src={logo} width={32} alt='Logo'/>
                <h1 className='text-4xl font-bold'>Wryta</h1>
            </div>
            <div className="links flex flex-col gap-2 pb-4 border-b-3 border-border">
                {sidebarNvigationLinks.map((items) => {
                    return(
                        <SidebarButtons key={items.name} items={items}/>
                    )
                })}
            </div>
            </div>
            <div className="bottom pb-2 flex flex-col gap-1">
                <p className="text-center font-medium text-muted border-b-2 border-border/50 pb-2">Lorem ipsum dolor sit amet consectetur adipisicing elit. In, dolorem.</p>
                {sidebarFooterLinks.map((items) => {
                    return(
                        <SidebarButtons key={items.name} items={items}/>
                    )
                })}
            </div>
        </div>
    )
}

export default Sidebar