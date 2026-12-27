import { UserGroup } from "lucide-react"
const TopCreators = () => {
    return (
        <div className="top-creators h-[35vh] border rounded-2xl flex flex-col gap-2 bg-surface-secondary p-4">
                    <h2 className=" text-lg w-full font-medium flex gap-2">
                    <UserGroup/>
                    Top Creators
                </h2>
                </div>
    )
}

export default TopCreators