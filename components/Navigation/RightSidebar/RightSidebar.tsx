import { CirclePlus, TrendingUp, UserGroup } from "lucide-react"
import Link from "next/link"
import TrendingTags from "./TrendingTags"
import TopCreators from "./TopCreators"
const RightSidebar = () =>{
    const tags=['poems', 'shayari' , 'nazm' , 'gazal' , 'quote' ,'love', 'sad', 'life']
    return(
        <aside className="absolute right-0 top-0 hidden min-h-full w-[clamp(14rem,20vw,18rem)] flex-col justify-between gap-6 border-l border-border bg-background p-4 md:flex">
            <div className="flex flex-col gap-4">
                <TrendingTags tags={tags}/>
                <TopCreators/>
            </div>
            
            <div className="w-full">
                <Link 
                    href={'/create'}
                    className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-4xl bg-accent px-4 py-3 text-lg text-primary-foreground transition-all duration-300"
                    >
                        <CirclePlus className="shrink-0"/>
                        Create a note
                </Link>
            </div>
        </aside>
    )
}

export default RightSidebar