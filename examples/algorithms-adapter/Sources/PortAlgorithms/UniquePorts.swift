import Algorithms

func callUniquePorts(_ input: UniquePortsInput) -> UniquePortsOutput {
    UniquePortsOutput(ports: Array(input.visits.uniqued()))
}
