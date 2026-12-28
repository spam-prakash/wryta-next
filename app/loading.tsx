import { CircleLoader } from "react-spinners"

const Loading = () => {
  return (
    <main className="mx-auto min-h-full w-full max-w-220 bg-background p-6 text-foreground  md:p-10">
      <CircleLoader/>
    </main>
  )
}

export default Loading