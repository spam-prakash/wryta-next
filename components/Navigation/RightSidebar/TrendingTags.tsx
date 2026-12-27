import { TrendingUp } from "lucide-react"

const TrendingTags = ({ tags }: { tags: string[] }) => {
    return(
        <div className="tags h-[25vh] border rounded-2xl flex flex-col gap-2 bg-surface-secondary p-4">
                <h2 className=" text-lg w-full font-medium flex gap-2">
                    <TrendingUp/>
                    Trending Tags
                </h2>
                <div className="flex flex-row flex-wrap gap-2 overflow-hidden">
                    {tags.map((tag: String, index: number) => (
                        <span
                        key={index}
                        className="text-center text-sm text-primary-foreground bg-accent/70 py-1 px-3 rounded-3xl"
                        >
                            #{tag}
                        </span>
                    ))}
                </div>
                </div>
    )
} 

export default TrendingTags