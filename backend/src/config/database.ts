import mongoose from 'mongoose'

let connectionPromise: Promise<void> | null = null

export async function connectDatabase(uri: string): Promise<void> {
  if (mongoose.connection.readyState === 1) return

  if (connectionPromise) {
    await connectionPromise
    return
  }

  connectionPromise = mongoose
    .connect(uri)
    .then(() => {
      console.log(`MongoDB connected: ${mongoose.connection.name}`)
    })
    .catch((error: unknown) => {
      connectionPromise = null
      console.error('Error connecting to MongoDB:', error)
      throw error
    })

  await connectionPromise
  connectionPromise = null
}
